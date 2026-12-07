import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import * as CuT from '../src';

const env = { account: '123456789012', region: 'us-east-1' };

describe('AtprotoHandleStack', () => {
  test('publishes the _atproto TXT record in the handle domain zone', () => {
    const app = new App({
      context: {
        'hosted-zone:account=123456789012:domainName=example.com:region=us-east-1': {
          Id: '/hostedzone/ZEXAMPLE123',
          Name: 'example.com.',
        },
      },
    });
    const stack = new CuT.AtprotoHandleStack(app, 'TestAtproto', {
      env,
      handleDomain: 'example.com',
      did: 'did:plc:bg22jzomb5hil632mbtqmlak',
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::Route53::RecordSet', 1);
    template.hasResourceProperties('AWS::Route53::RecordSet', {
      HostedZoneId: 'ZEXAMPLE123',
      Name: '_atproto.example.com.',
      Type: 'TXT',
      TTL: '300',
      ResourceRecords: ['"did=did:plc:bg22jzomb5hil632mbtqmlak"'],
    });
  });

  test.each(['did:plc:bg22jzomb5hil632mbtqmlak', 'did:web:example.com'])('accepts %s', (did) => {
    const app = new App();
    expect(
      () => new CuT.AtprotoHandleStack(app, 'TestGoodDid', { env, handleDomain: 'example.com', did }),
    ).not.toThrow();
  });

  test.each([
    '',
    'did:',
    'plc:bg22jzomb5hil632mbtqmlak',
    'did:plc:abc123',
    'did:plc:bg22jzomb5hil632mbtqmlak ',
    ' did:plc:bg22jzomb5hil632mbtqmlak',
    'did:plc:bg22jzomb5hil632mbtqmlak\n',
    'did:plc:BG22JZOMB5HIL632MBTQMLAK',
    'did:plc:bg22jzomb5hil632mbtqmla1',
    'did:plc:bg22jzomb5hil632mbtqmlakk',
    'did:key:zQ3shsEGGHVJu7CGT49W',
    'did:web:',
    'did:web:localhost%3A8080',
    'did:web:example.com:user:alice',
    'did:web:example.com/path',
    'did:web:exa mple.com',
    'did:web:example.com"; v=spf1',
    'did:plc:bg22jzomb5hil632mbtqmlak\u200b',
    'did:plc:bg22jzomb5hil632mbtqml\u0430k', // Cyrillic a
  ])('rejects %j', (did) => {
    const app = new App();
    expect(() => new CuT.AtprotoHandleStack(app, 'TestBadDid', { env, handleDomain: 'example.com', did })).toThrow(
      /did must be a did:plc or did:web identifier/,
    );
  });
});
