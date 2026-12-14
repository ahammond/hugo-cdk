function generateRedirectResponse(value: string) {
  return {
    status: '301',
    statusDescription: 'Found',
    headers: {
      location: [
        {
          key: 'Location',
          value: value,
        },
      ],
    },
  };
}

// Must stay async: the nodejs24.x Lambda runtime rejects callback-style handlers.
export const handler = async (event: any): Promise<any> => {
  const request = event.Records[0].cf.request;

  let prefixPath;

  if (request.uri.match(/\/$/)) {
    request.uri += 'index.html';
    return request;
  } else if ((prefixPath = request.uri.match('(.+)/index.html'))) {
    return generateRedirectResponse(prefixPath[1] + '/');
  } else if (request.uri.match('/[^/.]+$')) {
    return generateRedirectResponse(request.uri + '/');
  } else {
    return request;
  }
};
