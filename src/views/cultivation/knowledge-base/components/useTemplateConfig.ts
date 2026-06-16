import type { TemplateConfig } from 'lianshu-editor';
import { getTemplateList, createTemplate, updateTemplate, deleteTemplate } from '@/core/data/db/editor-template-repository';
import { successMessage } from '@/core/utils/messageUtils';

export function useTemplateConfig() {
  const templateConfig: TemplateConfig = {
    getTemplates: () => getTemplateList(),
    saveTemplate: async (title, contentJson) => {
      await createTemplate({ title, contentJson });
      successMessage('模板保存成功');
    },
    updateTemplate: (id, title, contentJson) => updateTemplate(id, title, contentJson).then(() => {}),
    deleteTemplate: (id) => deleteTemplate(id),
  };

  return { templateConfig };
}
