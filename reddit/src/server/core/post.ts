import { reddit } from '@devvit/web/server';

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: 'Shadow Boxing by Pawating — he points, you look anywhere but there!',
  });
};
