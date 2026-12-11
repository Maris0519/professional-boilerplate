
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from 'typeorm';

@Entity('users')
@Index(['email'], { unique: true })
@Index(['verificationToken'], { unique: true })
@Index(['resetPasswordToken'], { unique: true })
export class User {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'varchar', length: 100 })
    name!: string;

    @Column({ type: 'varchar', length: 100 })
    email!: string;

    @Column({ type: 'varchar', length: 255, select: false })
    password!: string;

    @Column({
        type: 'varchar',
        length: 20,
        default: 'user',
    })
    role!: 'admin' | 'user';

    @Column({ type: 'boolean', default: true })
    isActive!: boolean;

    @Column({ type: 'boolean', default: false })
    isVerified!: boolean;

    @Column({
        type: 'varchar',
        length: 255,
        nullable: true,
        select: false,
    })
    verificationToken!: string | null;

    @Column({ type: 'datetime', nullable: true })
    verificationTokenExpiry!: Date | null;

    @Column({
        type: 'varchar',
        length: 255,
        nullable: true,
        select: false,
    })
    resetPasswordToken!: string | null;

    @Column({ type: 'datetime', nullable: true })
    resetPasswordExpiry!: Date | null;

    @Column({ type: 'int', nullable: true })
    age!: number | null;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
