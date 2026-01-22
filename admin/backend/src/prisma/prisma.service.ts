import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY_MS = 1000; // Start with 1 second

  constructor() {
    super({
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
      log: ['warn', 'error'],
    });
  }

  onModuleInit() {
    // Don't connect during init - lazy connection on first query
    this.logger.log(
      'PrismaService initialized. Database connection will be established on first query.',
    );
  }

  async onModuleDestroy() {
    try {
      await this.$disconnect();
    } catch (error) {
      this.logger.warn('Error disconnecting from database' + error);
    }
  }

  /**
   * Execute a Prisma query with automatic retry on connection errors
   * Use this wrapper for critical queries that need retry logic
   */
  async executeWithRetry<T>(
    queryFn: () => Promise<T>,
    context?: string,
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.MAX_RETRIES; attempt++) {
      try {
        return await queryFn();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Check if it's a connection error
        const prismaError = error as Prisma.PrismaClientKnownRequestError;
        if (
          prismaError.code === 'P1001' || // Can't reach database server
          prismaError.code === 'P1017' // Server has closed the connection
        ) {
          if (attempt < this.MAX_RETRIES - 1) {
            const delayMs = this.RETRY_DELAY_MS * Math.pow(2, attempt); // Exponential backoff
            this.logger.warn(
              `Database connection error (${prismaError.code})${context ? ` in ${context}` : ''} on attempt ${attempt + 1}/${this.MAX_RETRIES}. Retrying in ${delayMs}ms...`,
            );

            // Wait before retrying
            await new Promise((resolve) => setTimeout(resolve, delayMs));

            // Try to reconnect
            try {
              await this.$disconnect();
            } catch (disconnectError) {
              // Ignore disconnect errors
            }

            continue; // Retry the query
          } else {
            this.logger.error(
              `Database connection failed after ${this.MAX_RETRIES} attempts${context ? ` in ${context}` : ''}. Error: ${prismaError.message}`,
            );
          }
        }

        // For non-connection errors or if retries exhausted, throw immediately
        throw error;
      }
    }

    // If we exhausted retries, throw the last error
    throw lastError || new Error('Database connection failed');
  }

  /**
   * Test database connection with retry logic
   */
  async testConnection(maxRetries: number = 3): Promise<boolean> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        await this.$queryRaw`SELECT 1`;
        this.logger.log('Database connection successful');
        return true;
      } catch (error) {
        const prismaError = error as Prisma.PrismaClientKnownRequestError;
        if (prismaError.code === 'P1001' && attempt < maxRetries - 1) {
          const delayMs = this.RETRY_DELAY_MS * Math.pow(2, attempt);
          this.logger.warn(
            `Connection test failed (attempt ${attempt + 1}/${maxRetries}). Retrying in ${delayMs}ms...`,
          );
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }
        this.logger.error('Database connection test failed:', error);
        return false;
      }
    }
    return false;
  }
}
