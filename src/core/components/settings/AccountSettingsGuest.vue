<template>
  <div class="account-settings-guest">
    <div class="setting-group">
      <!-- 用户头像 -->
      <div class="setting-item">
        <div class="setting-info">
          <div class="setting-label">头像</div>
          <div class="setting-desc">
            <div class="profile-avatar">
              <img
                v-if="userStore.userInfo?.user?.avatar"
                :src="userStore.userInfo.user.avatar"
                alt="头像"
                class="profile-avatar-img"
              />
              <div v-else class="profile-avatar-placeholder">
                {{ userStore.userInfo?.user?.nickName?.[0] || '修' }}
              </div>
            </div>
          </div>
        </div>
        <!-- 访客模式下可能不支持上传头像，或者仅支持本地设置（如果支持的话） -->
        <!-- 暂时保留按钮，但可能需要调整逻辑 -->
        <button
          class="setting-action-btn"
          @click="triggerAvatarUpload"
          :disabled="uploadingAvatar"
        >
          {{ uploadingAvatar ? '上传中...' : '更换' }}
        </button>
        <input
            ref="avatarInputRef"
            type="file"
            accept="image/*"
            style="display: none"
            @change="handleAvatarChange"
        />
      </div>

      <!-- 昵称 -->
      <div class="setting-item">
        <div class="setting-label">昵称</div>
        <div class="setting-content">
          <div class="setting-value" v-if="editingField !== 'nickName'">
            {{ userStore.userInfo?.user?.nickName || '未设置' }}
          </div>
          <input
            v-else
            type="text"
            v-model="editForm.nickName"
            class="setting-input"
            placeholder="请输入昵称"
            @keyup.enter="saveEdit('nickName')"
          />
        </div>
        <div class="setting-actions">
          <button
            v-if="editingField !== 'nickName'"
            class="setting-action-btn"
            @click="startEdit('nickName')"
          >
            编辑
          </button>
          <template v-else>
            <button class="setting-action-btn cancel" @click="cancelEdit" :disabled="saving">取消</button>
            <button class="setting-action-btn save" @click="saveEdit('nickName')" :disabled="saving">
              {{ saving ? '保存中...' : '保存' }}
            </button>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import useUserStore from '@/core/stores/user.ts';
import Message from '@/core/utils/messageUtils.ts';
import { SET_TOKEN } from '@/core/utils/user.ts';
import { writeFile, mkdir, exists } from '@tauri-apps/plugin-fs';
import { convertFileSrc } from '@tauri-apps/api/core';
import { appDataDir } from '@tauri-apps/api/path';

const userStore = useUserStore();
const editingField = ref<string | null>(null);
const saving = ref(false);
const uploadingAvatar = ref(false);
const avatarInputRef = ref<HTMLInputElement | null>(null);

const editForm = ref({
  nickName: '',
});

const startEdit = (field: string) => {
  editingField.value = field;
  if (field === 'nickName') {
    editForm.value.nickName = userStore.userInfo?.user?.nickName || '';
  }
};

const cancelEdit = () => {
  editingField.value = null;
};

// 更新信息的辅助函数 - 纯本地更新
const doUpdateUserInfo = (data: Record<string, any>) => {
  // 纯本地更新 store 和 localStorage
  if (userStore.userInfo.user) {
    userStore.userInfo.user = { ...userStore.userInfo.user, ...data };
    SET_TOKEN(JSON.stringify(userStore.userInfo));
  }
};

const saveEdit = async (field: string) => {
  const value = editForm.value[field as keyof typeof editForm.value];
  if (field === 'nickName' && !value.trim()) {
    Message.error('昵称不能为空');
    return;
  }

  saving.value = true;
  try {
    doUpdateUserInfo({ [field]: value || null });
    Message.success('保存成功');
    editingField.value = null;
  } catch (error: any) {
    Message.error(error.message || '保存失败');
  } finally {
    saving.value = false;
  }
};

const triggerAvatarUpload = () => {
  avatarInputRef.value?.click();
};

const handleAvatarChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    Message.error('请选择图片文件');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    Message.error('图片大小不能超过5MB');
    return;
  }

  uploadingAvatar.value = true;
  try {
    // 读取文件为 ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // 获取文件扩展名
    const ext = file.name.split('.').pop() || 'jpg';
    const timestamp = Date.now();
    const fileName = `avatar_${timestamp}.${ext}`;

    // 确保 ~/.lianshu/avatar/ 目录存在
    const appDataPath = await appDataDir();
    const avatarDir = `${appDataPath}avatar`;

    if (!await exists(avatarDir)) {
      await mkdir(avatarDir, { recursive: true });
    }

    // 保存文件
    const filePath = `${avatarDir}/${fileName}`;
    await writeFile(filePath, uint8Array);

    // 生成 asset:// URL
    const assetUrl = convertFileSrc(filePath);

    // 更新本地用户信息
    doUpdateUserInfo({ avatar: assetUrl });
    Message.success('头像更新成功');
  } catch (error: any) {
    console.error('头像保存失败:', error);
    Message.error('头像保存失败');
  } finally {
    uploadingAvatar.value = false;
    if (input) input.value = '';
  }
};

</script>

<style scoped lang="less">
// 复用 GlobalSettingsModal 中的样式，或者重新定义
// 为了方便，这里重新定义必要的样式，保持一致性

.setting-group {
  margin-bottom: 32px;
}

.setting-item {
  display: flex;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
  gap: 24px;

  &:last-child {
    border-bottom: none;
  }

  @media (max-width: 768px) {
    padding: 14px 0;
    gap: 16px;
    flex-wrap: wrap;
  }
}

.setting-info {
  flex: 1;
  min-width: 0;
}

.setting-label {
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text-primary, #1f2937);
  min-width: 100px;
  flex-shrink: 0;

  @media (max-width: 768px) {
    min-width: 80px;
    font-size: 14px;
  }
}

.setting-desc {
  font-size: 13px;
  color: var(--color-text-secondary, #6b7280);
  line-height: 1.5;
}

.setting-content {
  flex: 1;
  min-width: 0;
}

.setting-value {
  font-size: 15px;
  color: var(--color-text-secondary, #6b7280);
  line-height: 1.5;

  @media (max-width: 768px) {
    font-size: 14px;
  }
}

.setting-input {
  width: 100%;
  padding: 8px 12px;
  background-color: var(--color-bg-secondary, #f9fafb);
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  font-size: 15px;
  color: var(--color-text-primary, #1f2937);
  transition: all 0.2s;

  &:focus {
    outline: none;
    border-color: var(--color-primary, #f08080);
    box-shadow: 0 0 0 3px rgba(240, 128, 128, 0.1);
    background-color: var(--color-bg-primary, #ffffff);
  }

  @media (max-width: 768px) {
    font-size: 14px;
  }
}

.setting-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.setting-action-btn {
  padding: 6px 16px;
  background-color: transparent;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary, #6b7280);
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;

  &:hover {
    background-color: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
    border-color: var(--color-text-tertiary, #9ca3af);
    color: var(--color-text-primary, #1f2937);
  }

  &.cancel {
    color: var(--color-text-secondary, #6b7280);
  }

  &.save {
    background-color: var(--color-primary, #f08080);
    border-color: var(--color-primary, #f08080);
    color: white;

    &:hover {
      opacity: 0.9;
    }
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.profile-avatar {
  margin-top: 8px;
}

.profile-avatar-img {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--color-border, #e5e7eb);
}

.profile-avatar-placeholder {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: var(--color-primary, #f08080);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: bold;
  border: 2px solid var(--color-border, #e5e7eb);
}
</style>
