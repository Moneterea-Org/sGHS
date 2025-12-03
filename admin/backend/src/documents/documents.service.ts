import { BadRequestException, Injectable } from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse, UploadStream } from 'cloudinary';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class DocumentsService {
  constructor(private configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });

    // check for missing keys
    if (
      !this.configService.get('CLOUDINARY_API_KEY') ||
      !this.configService.get('CLOUDINARY_API_SECRET')
    ) {
      console.error(
        'Cloudinary keys are missing from environment configuration.',
      );
    }
  }

  async uploadImageDocument(file: Express.Multer.File): Promise<string> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/pdf',
      'image/svg+xml',
      'image/svg',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'Invalid file type. Only JPG, PNG, PDF, and SVG allowed',
      );
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      throw new BadRequestException('File too large. Maximum size is 5MB');
    }

    try {
      const uploadResult = await this.uploadToCloudinary(file);
      return uploadResult.secure_url;
    } catch (err) {
      // Type the error explicitly
      const error = err as Error;
      console.error('Cloudinary upload error:', error.message);
      throw new BadRequestException('Failed to upload file to Cloudinary');
    }
  }

  private uploadToCloudinary(
    file: Express.Multer.File,
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream: UploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'documents',
          resource_type: 'auto',
        },
        (error?: Error | null, result?: UploadApiResponse) => {
          if (error) return reject(error);
          if (!result) {
            return reject(new Error('Empty Cloudinary response'));
          }
          resolve(result);
        },
      );

      uploadStream.end(file.buffer);
    });
  }
}
