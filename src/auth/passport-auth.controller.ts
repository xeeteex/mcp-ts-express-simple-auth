import { Body, Controller, HttpCode, HttpStatus, Post, Get, UseGuards,Request, NotImplementedException, Req} from '@nestjs/common';
import { PassportLocalGuard } from './strategies/passport-local.guard';

import { AuthService } from './auth.service';
import { AuthGuard } from './guards/auth.guard';

@Controller('auth-v2')
export class PassportAuthenticationController{
  constructor(private authService:AuthService) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  @UseGuards(PassportLocalGuard)
  login(@Request() request) {
    return this.authService.signIn(request.user);
  }

  @UseGuards(AuthGuard)
  @Get('me')
  getUserInfo(@Request() request) {
    return request.user;
  }
}
