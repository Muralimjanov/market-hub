import * as jwt from 'jsonwebtoken';
import config from '../config/env';
import { UnauthorizedError } from '../utils/errors';

export interface TokenPayload extends jwt.JwtPayload {
    id: number;
    email: string;
    phone: string;
    user_type: string;
}

export const generateAccessToken = (payload: TokenPayload): string => {
    const options: jwt.SignOptions = {
        expiresIn: config.jwt.accessExpiration as jwt.SignOptions['expiresIn'],
    };

    return jwt.sign(
        payload,
        config.jwt.secret as jwt.Secret,
        options
    );
};


export const generateRefreshToken = (payload: TokenPayload): string => {
    const options: jwt.SignOptions = {
        expiresIn: config.jwt.refreshExpiration as jwt.SignOptions['expiresIn'],
    };

    return jwt.sign(
        payload,
        config.jwt.refreshSecret as jwt.Secret,
        options
    );
};


export const verifyAccessToken = (token: string): TokenPayload => {
    try {
        return jwt.verify(token, config.jwt.secret) as TokenPayload;
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new UnauthorizedError('Token expired');
        }
        throw new UnauthorizedError('Invalid token');
    }
};

export const verifyRefreshToken = (token: string): TokenPayload => {
    try {
        return jwt.verify(token, config.jwt.refreshSecret) as TokenPayload;
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new UnauthorizedError('Refresh token expired');
        }
        throw new UnauthorizedError('Invalid refresh token');
    }
};

export const generateTokens = (payload: TokenPayload) => {
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return { accessToken, refreshToken };
};