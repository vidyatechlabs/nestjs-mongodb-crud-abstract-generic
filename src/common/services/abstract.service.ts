import { ListQueryDto } from '../dto/pagination.dto';
import { AbstractRepository } from '../repositories/abstract.repository';

export abstract class AbstractService<
    T,
    CreateDto = Partial<T>,
    UpdateDto = Partial<T>,
> {
    protected constructor(
        protected readonly repository: AbstractRepository<T>,
    ) {}

    async findAll(dto: ListQueryDto) {
        return this.repository.findAll(dto);
    }

    async findOne(id: string) {
        return this.repository.findOne(id);
    }

    async create(data: CreateDto) {
        return this.repository.create(data as Partial<T>);
    }

    async update(id: string, data: UpdateDto) {
        return this.repository.update(id, data as Partial<T>);
    }

    async delete(id: string) {
        return this.repository.delete(id);
    }
}
