import { Controller } from '@nestjs/common';
import { AbstractController } from '../common/controllers/abstract.controller';
import { User } from './entities/user.schema';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UserController extends AbstractController<
    User,
    CreateUserDto,
    UpdateUserDto
> {
    constructor(protected readonly service: UserService) {
        super(service);
    }
}
