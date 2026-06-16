<script setup lang="ts">
import { ref, computed, inject, type Ref } from 'vue';
import { LianshuEditor, EDITOR_MARKDOWN_PROMPT, IMAGE_GENERATION_PROMPT } from 'lianshu-editor';
import 'lianshu-editor/style.css';
import { streamAIText } from '@/views/ai/services/ai-service';
import { uploadFromUrl } from '@/api/admin/oss/ossAPI';

interface Props {
  isLoading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isLoading: false
});

const emit = defineEmits<{
  (e: 'stream-start'): void;
  (e: 'stream-end', content: string): void;
  (e: 'stream-error', error: Error): void;
}>();

// 注入全局主题状态
const isDarkTheme = inject<Ref<boolean>>('isDarkTheme', ref(false));

// 根据全局主题状态计算当前主题
const currentTheme = computed(() => {
  return isDarkTheme.value ? 'dark' : 'light';
});

// 编辑器引用
const editorRef = ref<InstanceType<typeof LianshuEditor> | null>(null);

// 编辑器内容 - 使用和 DocumentEditor 一样的默认 HTML 格式（包含标题）
const editorContent = ref('<h1 class="document-title"></h1><p></p>');

// 当前是否正在流式输出
const isStreaming = ref(false);

/**
 * 触发 AI 整理请求
 * @param prompt 用户提示词（包含文档内容）
 * @param systemPrompt 系统提示词
 */
const triggerAIOrganize = async (prompt: string, systemPrompt: string) => {
  const editor = editorRef.value;
  if (!editor) {
    console.error('编辑器未就绪');
    return;
  }

  try {
    isStreaming.value = true;
    emit('stream-start');

    // 清空编辑器内容
    editor.editor?.commands.clearContent();

    // 开始流式输出
    const success = editor.startAIStream?.();
    if (!success) {
      throw new Error('无法启动流式输出');
    }

    // 合并系统提示词
    const fullSystemPrompt = systemPrompt + '\n\n' + EDITOR_MARKDOWN_PROMPT;

    // 调用 AI 服务
    const stream = streamAIText(prompt, {
      systemPrompt: fullSystemPrompt,
      temperature: 0.7
    });

    // 流式处理
    for await (const chunk of stream) {
      editor.streamContent?.(chunk);
    }

    // 结束流式输出
    editor.endAIStream?.();

    // 等待 finishStreamingPreview 完成 (endAIStream 内部有 100ms 延迟)
    await new Promise(resolve => setTimeout(resolve, 200));

    // 获取最终内容
    const finalContent = editor.getMarkdown?.() || '';
    emit('stream-end', finalContent);

  } catch (error: any) {
    console.error('AI 整理失败:', error);
    editorRef.value?.cancelAIStream?.();
    emit('stream-error', error);
  } finally {
    isStreaming.value = false;
  }
};

// 获取编辑器中的 Markdown 内容
const getContent = (): string => {
  return editorRef.value?.getMarkdown?.() || '';
};

// 获取编辑器中的 JSON 内容（用于保存到数据库的 contentJson 字段）
const getJSON = (): any => {
  return editorRef.value?.editor?.getJSON() || null;
};

// 是否有内容
const hasContent = computed(() => {
  const content = getContent();
  return content.trim().length > 0;
});

/**
 * 清空编辑器
 */
const clearContent = () => {
  editorRef.value?.editor?.commands.clearContent();
};

const ZHIPU_API_KEY = import.meta.env.VITE_ZHIPU_API_KEY;

// 图片生成风格后缀
const IMAGE_STYLE_SUFFIX = 'vintage book illustration style, ink and watercolor, textured paper background, muted cold colors, intricate details, hand-drawn, artstation, fairy tale vibe.';

/**
 * AI 图片生成处理函数
 */
async function handleAIImageGenerate(prompt: string): Promise<{ src: string; alt: string } | { error: string }> {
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
    
    // 转存到自己的服务器
    console.log('[图片生成] 正在转存到自己服务器...');
    const uploadResult = await uploadFromUrl(thirdPartyUrl, 'document');
    
    if (uploadResult.code === 200 || uploadResult.code === 0) {
      console.log('[图片生成] 转存成功:', uploadResult.data);
      return {
        src: uploadResult.data,
        alt: prompt
      };
    } else {
      console.warn('[图片生成] 转存失败，使用第三方 URL:', uploadResult.msg);
      return {
        src: thirdPartyUrl,
        alt: prompt
      };
    }
  } catch (err: any) {
    console.error('[图片生成] 异常:', err);
    return { error: err.message || '图片生成失败' };
  }
}

// 暴露方法给父组件
defineExpose({
  triggerAIOrganize,
  getContent,
  getJSON,
  clearContent,
  isStreaming,
  hasContent
});
</script>

<template>
  <div class="organize-editor-wrapper">
    <LianshuEditor
      ref="editorRef"
      v-model="editorContent"
      :editable="true"
      :theme="currentTheme"
      :on-ai-image-generate="handleAIImageGenerate"
      placeholder="输入 '/' 唤起菜单，或按空格开始 AI 写作..."
    />
  </div>
</template>

<style scoped lang="less">
.organize-editor-wrapper {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  background-color: var(--color-bg-primary, #ffffff);
}

// 调整内容区域样式，模仿 DocumentEditor
.organize-editor-wrapper :deep(.document-editor) {
  min-height: 100%;
}

.organize-editor-wrapper :deep(.editor-content) {
  min-height: 400px;
}

.organize-editor-wrapper :deep(.tiptap),
.organize-editor-wrapper :deep(.ProseMirror) {
  min-height: 400px;
}
</style>
