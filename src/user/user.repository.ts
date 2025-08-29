import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AbstractRepository } from '../common/repositories/abstract.repository';
import { User, UserDocument } from './entities/user.schema';

@Injectable()
export class UserRepository extends AbstractRepository<User> {
    constructor(
        @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    ) {
        super(userModel as unknown as Model<User>);
    }

    protected override getSearchableFields(): string[] {
        return ['name', 'email'];
    }

    protected override getSortableFields(): string[] {
        return ['_id', 'name', 'email', 'createdAt', 'updatedAt'];
    }
}
