import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateUserDto {
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @IsString()
    @MaxLength(100)
    phone: string;

    @IsEmail()
    @MaxLength(150)
    email: string;
}
