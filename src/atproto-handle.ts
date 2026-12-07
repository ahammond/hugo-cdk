import { Duration, Stack, StackProps } from 'aws-cdk-lib';
import { HostedZone, TxtRecord } from 'aws-cdk-lib/aws-route53';
import { Construct } from 'constructs';

export interface AtprotoHandleStackProps extends StackProps {
  /**
   * The domain used as the Bluesky / AT Protocol handle: mydomain.com
   * This domain MUST be a zone managed by AWS Route53.
   */
  readonly handleDomain: string;
  /**
   * The account DID the handle resolves to: did:plc:...
   */
  readonly did: string;
}

/**
 * Publishes the `_atproto` TXT record that verifies a domain as an
 * AT Protocol handle. See https://atproto.com/specs/handle
 */
export class AtprotoHandleStack extends Stack {
  constructor(scope: Construct, id: string, props: AtprotoHandleStackProps) {
    super(scope, id, props);

    // atproto supports did:plc (24 base32 chars) and hostname-only did:web. See https://atproto.com/specs/did
    if (!/^did:(plc:[a-z2-7]{24}|web:[a-z0-9.-]+)$/.test(props.did)) {
      throw new Error(`did must be a did:plc or did:web identifier, got "${props.did}"`);
    }

    const zone = HostedZone.fromLookup(this, 'Zone', {
      domainName: props.handleDomain,
    });

    new TxtRecord(this, 'AtprotoTxt', {
      zone,
      recordName: '_atproto',
      values: [`did=${props.did}`],
      ttl: Duration.minutes(5),
    });
  }
}
