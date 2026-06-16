import { EDITOR_MARKDOWN_PROMPT, IMAGE_GENERATION_PROMPT } from 'lianshu-editor';
import { streamAIText } from '@/views/ai/services/ai-service';
import { uploadFromUrl } from '@/api/admin/oss/ossAPI.ts';

const ZHIPU_API_KEY = import.meta.env.VITE_ZHIPU_API_KEY;

// 图片生成风格后缀（附加到每个图片prompt后面）
const IMAGE_STYLE_SUFFIX = 'vintage book illustration style, ink and watercolor, textured paper background, muted cold colors, intricate details, hand-drawn, artstation, fairy tale vibe.';

export function useAIRequest() {
  async function* handleAIRequest(
    prompt: string,
    options?: { withImage?: boolean }
  ): AsyncGenerator<string, void, unknown> {
    let systemPrompt = EDITOR_MARKDOWN_PROMPT;
    if (options?.withImage) {
      systemPrompt += '\n\n' + IMAGE_GENERATION_PROMPT;
    }

    console.log('========== AI 请求调试信息 ==========');
    console.log('用户输入:', prompt);
    console.log('图文并茂模式:', options?.withImage ?? false);
    console.log('=====================================');

    const stream = streamAIText(prompt, {
      systemPrompt,
      temperature: 0.7
    });

    for await (const chunk of stream) {
      yield chunk;
    }
  }

  async function handleAIImageGenerate(
    prompt: string
  ): Promise<{ src: string; alt: string } | { error: string }> {
    const fullPrompt = `${prompt}, ${IMAGE_STYLE_SUFFIX}`;
    console.log('[图片生成] 开始生成:', fullPrompt);

    try {
      if (!ZHIPU_API_KEY) {
        return { error: '未配置 VITE_ZHIPU_API_KEY' };
      }

      const response = await fetch('https://open.bigmodel.cn/api/paas/v4/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${ZHIPU_API_KEY}`
        },
        body: JSON.stringify({
          model: 'cogview-3-flash',
          prompt: fullPrompt,
          size: '1024x512',
          quality: 'standard',
          watermark_enabled: false
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[图片生成] API 错误:', errorText);
        return { error: `API 错误: ${response.status}` };
      }

      const data = await response.json();
      console.log('[图片生成] AI 返回数据:', data);

      if (!data.data || !data.data[0] || !data.data[0].url) {
        return { error: '未获取到图片 URL' };
      }

      const thirdPartyUrl = data.data[0].url;
      console.log('[图片生成] 第三方图片 URL:', thirdPartyUrl);

      console.log('[图片生成] 正在转存到自己服务器...');
      const uploadResult = await uploadFromUrl(thirdPartyUrl, 'document');

      if (uploadResult.code === 200 || uploadResult.code === 0) {
        console.log('[图片生成] 转存成功:', uploadResult.data);
        return { src: uploadResult.data, alt: prompt };
      } else {
        console.warn('[图片生成] 转存失败，使用第三方 URL:', uploadResult.msg);
        return { src: thirdPartyUrl, alt: prompt };
      }
    } catch (err: any) {
      console.error('[图片生成] 异常:', err);
      return { error: err.message || '图片生成失败' };
    }
  }

  return { handleAIRequest, handleAIImageGenerate };
}
