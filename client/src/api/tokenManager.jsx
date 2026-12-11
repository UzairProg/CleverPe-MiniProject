let accessToken = null;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('The authentication response did not include an access token.');
  }
  accessToken = token;
};

export const clearAccessToken = () => {
  accessToken = null;
};

export const getAccessTokenFromResponse = (response) => {
  const payload = response?.success === true ? response.data : response;
  const token = payload?.accessToken ?? payload?.access_token ?? payload?.token;

  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('The authentication response did not include an access token.');
  }

  return token;
};
