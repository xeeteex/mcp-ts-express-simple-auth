import { Controller, HttpCode, HttpStatus, Post, Get, UseGuards,Request} from '@nestjs/common';
import { PassportLocalGuard } from './strategies/passport-local.guard';
import { PassportJwtGuard } from './strategies/passport-jwt.guard';
import { AuthService } from './auth.service';


@Controller('auth-v2')
export class PassportAuthenticationController{
  constructor(private authService:AuthService) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  @UseGuards(PassportLocalGuard)
  login(@Request() request) {
    return this.authService.signIn(request.user);
  }

  @Get('me')
  @UseGuards(PassportJwtGuard)
  getUserInfo(@Request() request) {
    return request.user;
  }
}
