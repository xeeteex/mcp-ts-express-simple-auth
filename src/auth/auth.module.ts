import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from 'src/users/users.module';
import { JwtModule } from '@nestjs/jwt';
import { JWT_SECRET } from 'src/config/env-var';
import { PassportModule } from '@nestjs/passport';
import { PassportAuthenticationController } from './passport-auth.controller';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  providers: [AuthService,LocalStrategy,JwtStrategy],
  controllers: [AuthController, PassportAuthenticationController],
  imports: [UsersModule,
    JwtModule.register({
      global:true,
      secret:JWT_SECRET,
      signOptions: { expiresIn: '1d' }
    }), 
    PassportModule
  ],
})
export class AuthModule {}
