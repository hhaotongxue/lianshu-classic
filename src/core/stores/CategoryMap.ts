
interface CategoryMap {
    [key: string]: { [key: string]: string }; // 注意：这里将 key 的类型从 number 改为了 string，因为函数签名中 category 是 string  
}

export const categoryMaps: CategoryMap = {
    'cultivateType': {
        '1': '炼技',
        '2': '炼体',
        '3': '炼神'
    },
    'checkInType': {
        '1': '强制打卡',
        '2': '随心打卡'
    },
    'memoType': {
        '1': '每日备忘',
        '2': '长久备忘'
    },
};

// 导出函数以便在其他文件中使用  
export function getCategoryDisplayName(category: string, checkInDisplayCategory: string): string {
    const enumMap = categoryMaps[checkInDisplayCategory] || {};
    return enumMap[category] || '未知类别';
}