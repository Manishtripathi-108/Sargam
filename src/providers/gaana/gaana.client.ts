import { createHttpClient } from '../../utils/http.utils';
import GAANA_ROUTES from './gaana.routes';

export const gaanaClient = createHttpClient({
    baseURL: GAANA_ROUTES.BASE,
    headers: {
        Origin: 'https://gaana.com',
        Referer: 'https://gaana.com/',
        Connection: 'keep-alive',
        Host: 'gaana.com',
    },
    params: {
        country: 'IN',
    },
});

export const gaanaV2Client = createHttpClient({
    baseURL: GAANA_ROUTES.BASE_V2,
    headers: {
        Origin: 'https://gaana.com',
        Referer: 'https://gaana.com/',
        appVersion: 'V6',
        devicetype: 'GaanaWebsiteApp',
    },
    params: {
        country: 'IN',
    },
});
