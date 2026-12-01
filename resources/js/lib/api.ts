import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    withCredentials: true,
    withXSRFToken: true,
    headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    },
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;

        if (status === 401) {
            window.dispatchEvent(
                new CustomEvent('app:feedback', {
                    detail: {
                        type: 'error',
                        message: 'Your session has expired. Please log in again.',
                    },
                }),
            );

            // Redirect to login after showing the notification.
            window.setTimeout(() => {
                window.location.replace('/');
            }, 1500);
        }

        if (status === 403) {
            window.dispatchEvent(
                new CustomEvent('app:feedback', {
                    detail: {
                        type: 'error',
                        message: 'You do not have permission to perform this action.',
                    },
                }),
            );
        }

        return Promise.reject(error);
    },
);

export default api;
