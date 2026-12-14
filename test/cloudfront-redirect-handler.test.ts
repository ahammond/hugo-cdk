import { handler } from '../src/cloudfront-redirect.cloudfront-redirect';

describe('CloudFront Redirect Handler', () => {
  it('is async with no callback parameter (the nodejs24.x runtime rejects callback handlers)', async () => {
    expect(handler.length).toBeLessThan(3);
    const pending = handler({ Records: [{ cf: { request: { uri: '/' } } }] });
    expect(pending).toBeInstanceOf(Promise);
    await pending;
  });

  describe('directory path handling', () => {
    it('appends index.html to root path', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/index.html',
      });
    });

    it('appends index.html to directory path with trailing slash', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/blog/',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/blog/index.html',
      });
    });

    it('appends index.html to nested directory path', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/blog/posts/2024/',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/blog/posts/2024/index.html',
      });
    });
  });

  describe('index.html redirect handling', () => {
    it('passes through /index.html unchanged (no redirect at root)', async () => {
      // The regex (.+)/index.html requires at least one char before /index.html
      // so /index.html at root doesn't match and passes through
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/index.html',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/index.html',
      });
    });

    it('redirects /blog/index.html to /blog/', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/blog/index.html',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        status: '301',
        statusDescription: 'Found',
        headers: {
          location: [
            {
              key: 'Location',
              value: '/blog/',
            },
          ],
        },
      });
    });

    it('redirects nested /blog/posts/2024/index.html to /blog/posts/2024/', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/blog/posts/2024/index.html',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        status: '301',
        statusDescription: 'Found',
        headers: {
          location: [
            {
              key: 'Location',
              value: '/blog/posts/2024/',
            },
          ],
        },
      });
    });
  });

  describe('extensionless path redirect handling', () => {
    it('redirects /about to /about/', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/about',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        status: '301',
        statusDescription: 'Found',
        headers: {
          location: [
            {
              key: 'Location',
              value: '/about/',
            },
          ],
        },
      });
    });

    it('redirects /blog/posts to /blog/posts/', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/blog/posts',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        status: '301',
        statusDescription: 'Found',
        headers: {
          location: [
            {
              key: 'Location',
              value: '/blog/posts/',
            },
          ],
        },
      });
    });
  });

  describe('file path pass-through handling', () => {
    it('passes through CSS file unchanged', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/styles/main.css',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/styles/main.css',
      });
    });

    it('passes through JavaScript file unchanged', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/js/app.js',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/js/app.js',
      });
    });

    it('passes through image file unchanged', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/images/logo.png',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/images/logo.png',
      });
    });

    it('passes through HTML file (not index.html) unchanged', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/404.html',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/404.html',
      });
    });

    it('passes through file with multiple dots unchanged', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/files/document.backup.pdf',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/files/document.backup.pdf',
      });
    });
  });

  describe('edge cases', () => {
    it('treats path with query parameters as extensionless and redirects', async () => {
      // The URI includes query parameters, so '/blog/?page=2' matches the extensionless
      // pattern and gets redirected to '/blog/?page=2/'
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/blog/?page=2',
                querystring: 'page=2',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        status: '301',
        statusDescription: 'Found',
        headers: {
          location: [
            {
              key: 'Location',
              value: '/blog/?page=2/',
            },
          ],
        },
      });
    });

    it('handles very long nested path', async () => {
      const event = {
        Records: [
          {
            cf: {
              request: {
                uri: '/a/b/c/d/e/f/g/',
              },
            },
          },
        ],
      };

      const result = await handler(event);

      expect(result).toEqual({
        uri: '/a/b/c/d/e/f/g/index.html',
      });
    });
  });
});
