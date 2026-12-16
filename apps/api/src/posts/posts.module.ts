import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminPostsController, PublicPostsController } from './posts.controller';
import { PostsService } from './posts.service';

@Module({
  imports: [AuthModule],
  controllers: [PublicPostsController, AdminPostsController],
  providers: [PostsService],
  exports: [PostsService],
})
export class PostsModule {}
