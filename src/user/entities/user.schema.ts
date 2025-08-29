import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, collection: 'users' })
export class User {
    _id: string;

    @Prop({ required: true, maxlength: 100 })
    name: string;

    @Prop({
        required: true,
        unique: true,
        maxlength: 150,
        lowercase: true,
        trim: true,
    })
    email: string;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ name: 'text', email: 'text' });
