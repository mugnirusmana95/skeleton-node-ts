import { Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'chatMembers', schema: 'notify' })
export class ChatMember {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid' }) roomId!: string;
  @Column({ type: 'varchar', length: 10 }) actorType!: 'user' | 'public';
  @Column({ type: 'uuid' }) actorId!: string;
  @Column({ type: 'varchar' }) actorName!: string;
  @Column({ type: 'varchar' }) role!: string;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
  @DeleteDateColumn({ type: 'timestamptz' }) deletedAt!: Date | null;
}
