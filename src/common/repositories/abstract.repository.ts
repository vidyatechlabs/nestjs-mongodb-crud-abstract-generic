import { FilterQuery, Model } from 'mongoose';
import { ListQueryDto, PaginatedResult } from '../dto/pagination.dto';

export abstract class AbstractRepository<T> {
    protected constructor(protected readonly model: Model<T>) {}

    protected getSearchableFields(): string[] {
        return [];
    }
    protected getSortableFields(): string[] {
        return ['_id'];
    }

    async findAll(query: ListQueryDto): Promise<PaginatedResult<T>> {
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const { search, sortBy, order, filters } = query;

        const skip = (page - 1) * limit;

        const filter: FilterQuery<T> = {};

        if (search) {
            try {
                // ✅ Try text search
                filter['$text'] = { $search: search } as any;
            } catch {
                // ✅ Fallback to regex
                const regex = new RegExp(search, 'i');
                const fields = this.getSearchableFields();
                if (fields.length > 0) {
                    filter['$or'] = fields.map(
                        (f) => ({ [f]: regex }) as unknown as FilterQuery<T>,
                    );
                }
            }
        }

        if (filters) {
            Object.assign(filter, filters);
        }

        const sort: any = {};
        if (sortBy) {
            sort[sortBy] = order?.toLowerCase() === 'desc' ? -1 : 1;
        }

        const [data, total] = await Promise.all([
            this.model.find(filter).skip(skip).limit(limit).sort(sort).exec(),
            this.model.countDocuments(filter).exec(),
        ]);

        return { data: data as any, total, page, limit };
    }

    async findOne(id: string): Promise<T | null> {
        return await this.model.findById(id).exec();
    }

    async create(doc: Partial<T>): Promise<T> {
        const created = await this.model.create(doc as any);
        return created.toObject
            ? (created.toObject() as any)
            : (created as any);
    }

    async update(id: string, doc: Partial<T>): Promise<T> {
        const updated = await this.model
            .findByIdAndUpdate(id,  { $set: doc }, {
                new: true,
                runValidators: true,
            })
            .exec();
        if (!updated) throw new Error(`Document with id ${id} not found`);
        return updated.toObject
            ? (updated.toObject() as any)
            : (updated as any);
    }

    async delete(id: string): Promise<void> {
        await this.model.findByIdAndDelete(id).exec();
    }
}
