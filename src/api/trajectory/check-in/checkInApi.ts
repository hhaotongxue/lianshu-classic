import * as checkInRepo from "@/core/data/db/check-in-repository";
import * as checkInDailyRepo from "@/core/data/db/check-in-daily-repository";
import {
    CheckInParam,
    CheckInDailyParam
} from "@/api/trajectory/check-in/checkInData.ts";
export const saveCheckInAPI = async (data: CheckInParam) => {
    try {
        const id = await checkInRepo.saveCheckIn({
            ...data,
            cultivateType: data.cultivateType ?? undefined,
            checkInType: data.checkInType ?? undefined,
            status: 'status' in data ? (data.status as any) : undefined
        });
        return { code: 200, msg: 'Success', data: { id } };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const deleteCheckInByIdAPI = async (checkInId: string | number) => {
    if (!checkInId) return { code: 400, msg: 'Missing ID' };
    try {
        await checkInRepo.deleteCheckIn(String(checkInId));
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const getCheckInByIdAPI = async (checkInId: string) => {
    try {
        const data = await checkInRepo.getCheckInById(checkInId);
        return { code: 200, msg: 'Success', data };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const getCheckInDoneRateByIdAPI = async (checkInId: string) => {
    try {
        const stats = await checkInDailyRepo.getCheckInDoneRate(checkInId);
        return {
            code: 200,
            msg: 'Success',
            data: {
                checkInId,
                ...stats
            }
        };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const getCheckInListAPI = async () => {
    try {
        const list = await checkInRepo.getCheckInList();
        return { code: 200, msg: 'Success', data: list };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 根据状态获取打卡列表
 * @param status 状态：null-全部，IN_PROGRESS-进行中，ENDED-已结束，NOT_STARTED-未开始
 */
export const getCheckInListByStatusAPI = async (status?: string | null) => {
    try {
        const list = await checkInRepo.getCheckInListByStatus(status);
        return { code: 200, msg: 'Success', data: list };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const getCheckInDailyByIdAPI = async (checkInDailyId: string) => {
    try {
        const data = await checkInDailyRepo.getCheckInDailyById(checkInDailyId);
        return { code: 200, msg: 'Success', data };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const getCheckInDailyListAPI = async (data: CheckInDailyParam) => {
    try {
        const list = await checkInDailyRepo.getCheckInDailyList({
            checkInId: data.checkInId,
            checkInIds: data.checkInIds,
            startDate: data.beginTime, // Map beginTime -> startDate
            endDate: data.endTime,     // Map endTime -> endDate
        });
        return { code: 200, msg: 'Success', data: list };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const changeCheckedAPI = async (data: CheckInDailyParam) => {
    if (!data.id) return { code: 400, msg: 'Missing ID' };
    try {
        await checkInDailyRepo.changeChecked(data.id, data.done ?? false);
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const saveCheckInDailyAPI = async (data: CheckInDailyParam) => {
    try {
        const id = await checkInDailyRepo.saveCheckInDaily({
            ...data,
            checkInType: data.checkInType ?? undefined,
            cultivateType: data.cultivateType ?? undefined,
            done: data.done ?? undefined,
            enabled: data.enabled ?? undefined
        });
        return { code: 200, msg: 'Success', data: { id } };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

/**
 * 批量保存打卡设置排序
 */
export const saveCheckInListSortAPI = async (ids: string[]): Promise<{ code: number; msg: string }> => {
    try {
        const updates = ids.map((id, index) => ({ id, sort: index }));
        await checkInRepo.updateCheckInSorts(updates);
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

