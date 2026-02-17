import { Module } from '@nestjs/common';
import { tokenMintService } from './token-mint.service';

@Module({
  providers: [tokenMintService],
})
export class TokenMintModule {}
