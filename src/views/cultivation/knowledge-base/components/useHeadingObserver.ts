import { ref, type Ref } from 'vue';

export function useHeadingObserver(
  editorRef: Ref<any>,
  scrollable: Ref<boolean>,
  emit: (event: any, ...args: any[]) => void
) {
  const activeHeadingIndex = ref(-1);
  let observer: IntersectionObserver | null = null;
  let scrollContainer: HTMLElement | null = null;
  let isManualScrolling = false; // 标记是否正在手动滚动

  const updateOutline = () => {
    if (!editorRef.value) return;
    try {
      const headings = editorRef.value.getOutline();
      emit('update:outline', headings);
    } catch (error) {
      console.error('获取大纲失败:', error);
    }
  };

  const initIntersectionObserver = () => {
    if (observer) {
      observer.disconnect();
    }

    if (!editorRef.value) return;

    const editorElement = editorRef.value.$el as HTMLElement;
    scrollContainer = editorElement.querySelector('.editor-content') as HTMLElement;

    if (!scrollContainer) return;

    const headings = scrollContainer.querySelectorAll('h1, h2, h3');
    if (!headings || headings.length === 0) return;

    const options = {
      root: scrollable.value ? (scrollContainer || editorElement) : null,
      rootMargin: '-10% 0px -60% 0px',
      threshold: 0
    };

    observer = new IntersectionObserver((entries) => {
      // 如果正在手动滚动，忽略 IntersectionObserver 的更新
      if (isManualScrolling) return;

      const visibleEntries = entries.filter(e => e.isIntersecting);

      if (visibleEntries.length > 0) {
        const target = visibleEntries[0].target;
        const allHeadings = Array.from(headings);
        const index = allHeadings.indexOf(target as HTMLElement);

        if (index !== -1 && index !== activeHeadingIndex.value) {
          activeHeadingIndex.value = index;
          emit('active-heading-change', index);
        }
      }
    }, options);

    headings.forEach(heading => {
      observer!.observe(heading);
    });
  };

  const scrollToHeading = (id: string) => {
    if (!editorRef.value) return;

    // 标记开始手动滚动
    isManualScrolling = true;

    editorRef.value.scrollToHeading(id);

    // 滚动完成后，延迟恢复 IntersectionObserver
    setTimeout(() => {
      isManualScrolling = false;
    }, 800); // 给足够的时间让滚动动画完成
  };

  const cleanupObserver = () => {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  };

  return {
    activeHeadingIndex,
    updateOutline,
    initIntersectionObserver,
    scrollToHeading,
    cleanupObserver
  };
}
