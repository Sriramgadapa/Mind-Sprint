import {
    PipeTransform,
    Injectable,
    ArgumentMetadata,
    BadRequestException,
} from '@nestjs/common';
import { validate, ValidationError as ClassValidatorError } from 'class-validator';
import { plainToClass } from 'class-transformer';

@Injectable()
export class ValidationPipe implements PipeTransform<any> {
    async transform(value: any, { metatype }: ArgumentMetadata) {
        if (!metatype || !this.toValidate(metatype)) {
            return value;
        }

        const object = plainToClass(metatype, value);
        const errors = await validate(object, {
            whitelist: true, // Strip properties that don't have decorators
            forbidNonWhitelisted: true, // Throw error if non-whitelisted properties exist
            transform: true, // Transform to correct types
        });

        if (errors.length > 0) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: this.formatErrors(errors),
            });
        }

        return object;
    }

    private toValidate(metatype: Function): boolean {
        const types: Function[] = [String, Boolean, Number, Array, Object];
        return !types.includes(metatype);
    }

    private formatErrors(errors: ClassValidatorError[]): any {
        return errors.reduce((acc, err) => {
            const constraints = err.constraints || {};
            acc[err.property] = Object.values(constraints);

            // Handle nested errors
            if (err.children && err.children.length > 0) {
                acc[err.property] = this.formatErrors(err.children);
            }

            return acc;
        }, {} as any);
    }
}
