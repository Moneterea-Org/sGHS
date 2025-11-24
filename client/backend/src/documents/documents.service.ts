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

  async uploadDocument(
    file: Express.Multer.File,
    userId: string,
    documentType?: string, // Optional: further categorize documents
  ): Promise<UploadApiResponse> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/pdf',
      'image/svg+xml',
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
      const uploadResult = await this.uploadToCloudinary(
        file,
        userId,
        documentType,
      );
      return uploadResult;
    } catch (err) {
      const error = err as Error;
      console.error('Cloudinary upload error:', error.message);
      throw new BadRequestException('Failed to upload file to Cloudinary');
    }
  }

  private uploadToCloudinary(
    file: Express.Multer.File,
    userId: string,
    documentType?: string,
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      // Create folder structure: documents/userId/documentType (optional)
      const folderPath = documentType
        ? `documents/${userId}/${documentType}`
        : `documents/${userId}`;

      const uploadStream: UploadStream = cloudinary.uploader.upload_stream(
        {
          folder: folderPath,
          resource_type: 'auto',
          // Add unique filename to prevent overwrites
          use_filename: true,
          unique_filename: true,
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

  async deleteCloudinaryImage(publicId: unknown): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId as string, {
        resource_type: 'auto',
      });
    } catch (error) {
      console.error('Cloudinary deletion error:', (error as Error).message);
      throw new BadRequestException('Failed to delete file from Cloudinary');
    }
  }

  // Helper method to delete all documents for a user
  async deleteUserFolder(userId: string): Promise<void> {
    try {
      await cloudinary.api.delete_resources_by_prefix(`documents/${userId}`);
      await cloudinary.api.delete_folder(`documents/${userId}`);
    } catch (error) {
      console.error(
        'Cloudinary folder deletion error:',
        (error as Error).message,
      );
      throw new BadRequestException(
        'Failed to delete user folder from Cloudinary',
      );
    }
  }
}
