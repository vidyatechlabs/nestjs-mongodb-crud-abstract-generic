import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    Put,
    Query,
} from '@nestjs/common';
import { AbstractService } from '../services/abstract.service';
import { ListQueryDto } from '../dto/pagination.dto';

export function IdParam() {
    return Param('id'); // simple helper if you want to swap id type later
}

export abstract class AbstractController<T, CreateDto = any, UpdateDto = any> {
    protected constructor(
        protected readonly service: AbstractService<T, CreateDto, UpdateDto>,
    ) {}

    
    /***:-  GET - basic listing with query params  -:***/
    @Get()
    async findAll(@Query() query: any) {
        console.log('sdsd');

        return this.service.findAll(query);
    }

    @Get(':id')
    async findOne(@IdParam() id: string) {
        console.log(id);

        return await this.service.findOne(id);
    }

    @Post('search')
    async advancedSearch(@Body() query: ListQueryDto) {
        console.log('pk');

        return await this.service.findAll(query);
    }

    @Post()
    async create(@Body() dto: CreateDto) {
        return await this.service.create(dto);
    }

    @Put(':id')
    async update(@IdParam() id: string, @Body() dto: UpdateDto) {
        return this.service.update(id, dto);
    }

    @Delete(':id')
    async remove(@IdParam() id: string) {
        return this.service.delete(id);
    }
}
