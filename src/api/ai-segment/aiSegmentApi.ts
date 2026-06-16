/**
 * AI 内容分段 API
 * 用于小红书导出，使用智谱 AI (GLM-4) 将长文分成多个适合图片展示的段落
 */

import request from '@/core/utils/request'

/**
 * 分段结果
 */
export interface SegmentResult {
    segments: string[];     // 分段后的 HTML 数组
    plainText: string;      // 整体纯文本
}

/**
 * 调用智谱 AI 进行内容分段
 * @param content 原始 HTML 内容
 */
export const segmentContentWithAI = async (
    content: string
): Promise<SegmentResult> => {
    // 提取纯文本
    const div = document.createElement('div');
    div.innerHTML = content;
    const plainText = div.textContent || div.innerText || '';

    // 如果内容太短，直接返回原内容
    if (plainText.length < 100) {
        return {
            segments: [content],
            plainText
        };
    }

    try {
        console.log('[AI分段] 调用后端AI分段接口...');

        const response = await request.post<any, SegmentResult>(
            '/ai/segment/content',
            { content }
        );

        if (Array.isArray(response.segments) && response.segments.length > 0) {
            console.log('[AI分段] 成功分成', response.segments.length, '段');
            return {
                segments: response.segments,
                plainText
            };
        }

        throw new Error('后端返回格式不正确');

    } catch (error) {
        console.error('[AI分段] 失败，使用本地分段:', error);
        // 降级到本地分段
        return localSegment(content, plainText);
    }
}

/**
 * 本地简单分段（作为降级方案）
 */
function localSegment(html: string, plainText: string): SegmentResult {
    const div = document.createElement('div');
    div.innerHTML = html;

    const result: string[] = [];
    let currentSegment = '';

    const children = Array.from(div.children);

    for (const child of children) {
        const tagName = child.tagName.toLowerCase();
        const content = child.outerHTML;

        // 遇到 h1/h2 开始新段落
        if ((tagName === 'h1' || tagName === 'h2') && currentSegment.trim()) {
            result.push(currentSegment);
            currentSegment = content;
        } else {
            currentSegment += content;
            // 每累积一定内容分段
            const textLength = (child.textContent || '').length;
            if (currentSegment.length > 500 || textLength > 150) {
                result.push(currentSegment);
                currentSegment = '';
            }
        }
    }

    if (currentSegment.trim()) {
        result.push(currentSegment);
    }

    // 确保至少有一个段落
    if (result.length === 0 && html) {
        result.push(html);
    }

    return { segments: result, plainText };
}
