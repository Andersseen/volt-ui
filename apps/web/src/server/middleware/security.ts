import { defineEventHandler, setHeaders } from 'h3';
import { SECURITY_HEADERS } from '../../../../../packages/shared/security-headers';

export default defineEventHandler(event => setHeaders(event, SECURITY_HEADERS));
