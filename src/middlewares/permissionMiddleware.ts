import { Forbidden, InternalServer, Unauthorized } from '~/helpers/exceptionHelper'
import repository from '~/repositories'
import { User } from '~/entities/userEntity'
import { RolePermission } from '~/entities/rolePermissionEntity'

type PermissionType = 'permission' | 'role' | 'auto'

export const permissionMiddleware = (
  permissionValue: string | string[],
  type: PermissionType = 'auto'
) => {
  return async (req: Req, _res: Res, next: Next) => {
    const authorization = req.cookies.token

    if (!authorization || !req.auth?.userId) {
      throw new Unauthorized('Authentication is required. Please login first.')
    }

    const user = await repository.findBy(User, {
      field: 'id',
      value: String(req.auth.userId),
      withRelation: [{ relation: 'user.role', alias: 'role' }],
    })

    if (!user || !user.role) {
      throw new Unauthorized('Authentication is required. Please login first.')
    }

    // bypass if superadmin
    if (user.role.code === 'su') {
      return next()
    }

    const values = Array.isArray(permissionValue)
      ? permissionValue
      : [permissionValue]

    if (values.length === 0 || values.some((value) => !value.trim())) {
      throw new Forbidden('Invalid permission value.')
    }

    // Pisahkan mana role dan mana permission
    const roleValues: string[] = []
    const permissionValues: string[] = []

    for (const value of values) {
      if (type === 'role') {
        roleValues.push(value)
      } else if (type === 'permission') {
        permissionValues.push(value)
      } else {
        // mode 'auto': yang ada titik (.) = permission, selain itu = role
        if (value.includes('.')) {
          permissionValues.push(value)
        } else {
          roleValues.push(value)
        }
      }
    }

    // 1. Cek role terlebih dahulu (cepat, tanpa query tambahan ke DB)
    if (roleValues.includes(user.role.code)) {
      return next()
    }

    // Jika tidak ada permission yang perlu dicek, berarti gagal otorisasi
    if (permissionValues.length === 0) {
      throw new Forbidden('You are not authorized to perform this action.')
    }

    // 2. Validasi & cek permission action
    const permissions = permissionValues.map((value) => {
      const [featureRequired, actionRequired, ...extra] = value.split('.')

      if (!featureRequired || !actionRequired || extra.length > 0) {
        throw new InternalServer('Invalid permission format.')
      }

      return { featureRequired, actionRequired }
    })

    const permissionResults = await Promise.all(
      permissions.map(({ featureRequired, actionRequired }) =>
        repository.find(RolePermission, {
          where: {
            condition: `
              rolePermission.roleId = :roleIdRequired AND
              feature.code = :featureRequired AND
              featureAction.code = :actionRequired AND
              featurePermission.isActive = :isActiveRequired
            `,
            value: {
              roleIdRequired: user.role.id,
              featureRequired,
              actionRequired,
              isActiveRequired: true,
            },
          },
          withRelation: [
            {
              relation: 'rolePermission.featurePermission',
              alias: 'featurePermission',
            },
            {
              relation: 'featurePermission.feature',
              alias: 'feature',
            },
            {
              relation: 'featurePermission.featureAction',
              alias: 'featureAction',
            },
          ],
        })
      )
    )

    if (!permissionResults.some(Boolean)) {
      throw new Forbidden('You are not authorized to perform this action.')
    }

    return next()
  }
}