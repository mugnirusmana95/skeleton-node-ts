import { AppDataSource } from '~/configs/dataSource'
import { Role } from '~/entities/roleEntity'
import { Feature } from '~/entities/featureEntity'
import { FeatureAction } from '~/entities/featureActionEntity'
import { FeaturePermission } from '~/entities/featurePermissionEntity'
import { RolePermission } from '~/entities/rolePermissionEntity'

import repository from '~/repositories'

import dataRolePermissions from '~/seeders/data/rolePermission.json'

export type TRolePermission = {
  role: string
  permissions: string[]
}

export const rolePermissions: TRolePermission[] = dataRolePermissions

export const insertRolePermissionSeeder = async () => {
  return await AppDataSource.transaction(async (trx) => {
    for (const item of rolePermissions) {
      console.log('----------------------------------------------')
      console.log('FINDING role', item.role)

      const role = await repository.findBy(
        Role,
        { field: 'code', value: item.role, withDeleted: true },
        trx
      )

      if (!role) {
        console.log('Role not found, skipped...')
        continue
      }

      console.log('Role found')

      for (const itemRp of item.permissions) {
        const [featureCode, permissionCode] = itemRp.split('.')

        if (!featureCode || !permissionCode) {
          console.log('Invalid permission format, skipped...', itemRp)
          continue
        }

        const feature = await repository.findBy(
          Feature,
          { field: 'code', value: featureCode, withDeleted: true },
          trx
        )
        const permission = await repository.findBy(
          FeatureAction,
          { field: 'code', value: permissionCode, withDeleted: true },
          trx
        )

        if (!feature || !permission) {
          console.log('Feature or Permission not found, skipped...', itemRp)
          continue
        }

        let featurePermission = await repository.find(
          FeaturePermission,
          {
            where: {
              condition:
                'featurePermission.featureId = :featureId AND featurePermission.featureActionId = :permissionId',
              value: { featureId: feature.id, permissionId: permission.id },
            },
            withDeleted: true,
          },
          trx
        )

        if (!featurePermission) {
          console.log('FeaturePermission not found, creating new...')
          featurePermission = await repository.create(
            FeaturePermission,
            {
              featureId: feature.id,
              featureActionId: permission.id,
              isActive: true,
            },
            trx
          )
        }

        // 2. Cari RolePermission, jika belum ada maka buat baru
        const rolePermission = await repository.find(
          RolePermission,
          {
            where: {
              condition:
                'rolePermission.roleId = :roleId AND rolePermission.featurePermissionId = :featurePermissionId',
              value: {
                roleId: role.id,
                featurePermissionId: featurePermission.id,
              },
            },
            withDeleted: true,
          },
          trx
        )

        if (!rolePermission) {
          await repository.create(
            RolePermission,
            {
              roleId: role.id,
              featurePermissionId: featurePermission.id,
              isActive: true,
            },
            trx
          )
          console.log('RolePermission created:', item.role, itemRp)
        } else {
          console.log('RolePermission found, skipped...', item.role, itemRp)
        }
      }
    }
  })
}