import {
  BedrockRuntimeClient,
  InvokeModelWithResponseStreamCommand,
} from '@aws-sdk/client-bedrock-runtime';
import { fromSSO } from '@aws-sdk/credential-providers';

export class BedrockClient {
  constructor(accessKeyId = null, secretAccessKey = null, region = 'us-east-1', ssoProfile = null) {
    const clientConfig = { region };

    // If explicit credentials provided, use them
    if (accessKeyId && secretAccessKey) {
      clientConfig.credentials = {
        accessKeyId,
        secretAccessKey,
      };
    }
    // If SSO profile specified, use SSO credentials
    else if (ssoProfile) {
      clientConfig.credentials = fromSSO({ profile: ssoProfile });
    }
    // Otherwise, use default credential chain (SSO, environment, instance profile, etc.)
    // AWS SDK will automatically check:
    // 1. Environment variables (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)
    // 2. SSO credentials from ~/.aws/credentials
    // 3. EC2 instance profile

    this.client = new BedrockRuntimeClient(clientConfig);
    this.region = region;
  }

  /**
   * Stream Claude responses from AWS Bedrock
   * @param {Array} messages - Array of message objects with role and content
   * @param {Function} onChunk - Callback for each response chunk
   * @param {Object} options - Additional options (model, maxTokens, etc.)
   */
  async streamClaude(messages, onChunk, options = {}) {
    const {
      model = 'us.anthropic.claude-sonnet-4-5-20250929-v1:0',
      maxTokens = 4096,
      temperature = 1.0,
    } = options;

    const payload = {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: maxTokens,
      temperature,
      messages,
    };

    const command = new InvokeModelWithResponseStreamCommand({
      modelId: model,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(payload),
    });

    try {
      const response = await this.client.send(command);

      let fullResponse = '';

      for await (const event of response.body) {
        if (event.chunk) {
          const chunk = JSON.parse(new TextDecoder().decode(event.chunk.bytes));

          if (chunk.type === 'content_block_delta' && chunk.delta?.text) {
            const text = chunk.delta.text;
            fullResponse += text;
            onChunk(text);
          } else if (chunk.type === 'message_stop') {
            break;
          } else if (chunk.type === 'error') {
            throw new Error(`Bedrock error: ${chunk.error?.message || 'Unknown error'}`);
          }
        }
      }

      return fullResponse;
    } catch (error) {
      console.error('Bedrock streaming error:', error);
      throw new Error(`Failed to stream from Bedrock: ${error.message}`);
    }
  }

  /**
   * Non-streaming version for simpler use cases
   */
  async invokeClaude(messages, options = {}) {
    let fullResponse = '';
    await this.streamClaude(messages, (chunk) => {
      fullResponse += chunk;
    }, options);
    return fullResponse;
  }
}

export default BedrockClient;
