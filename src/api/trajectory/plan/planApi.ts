import * as repo from "@/core/data/db/plan-repository";
import { PlanParam } from "@/api/trajectory/plan/planData.ts";

export const savePlanAPI = async (data: PlanParam) => {
    try {
        const id = await repo.savePlan({
            ...data,
            cultivateType: data.cultivateType ?? undefined,
            done: data.done ?? undefined,
            sort: data.sort ?? undefined,
            status: data.status ?? undefined,
        });
        return { code: 200, msg: 'Success', data: { id } };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const savePlanListAPI = async (data: PlanParam[]) => {
    try {
        for (const item of data) {
            await repo.savePlan({
                ...item,
                cultivateType: item.cultivateType ?? undefined,
                done: item.done ?? undefined,
                sort: item.sort ?? undefined,
                status: item.status ?? undefined,
            });
        }
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const savePlanListSortAPI = async (ids: (string | undefined)[]) => {
    try {
        const validIds = ids.filter((id): id is string => !!id);
        await repo.savePlanListSort(validIds);
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const getPlanListAPI = async (data: PlanParam) => {
    try {
        const list = await repo.getPlanList({
            cultivateType: data.cultivateType,
            status: data.status,
            done: data.done
        });
        return { code: 200, msg: 'Success', data: list };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const getPlanByIdAPI = async (id: string | null) => {
    if (!id) return { code: 400, msg: 'Missing ID' };
    try {
        const plan = await repo.getPlanById(id);
        return { code: 200, msg: 'Success', data: plan };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};

export const deletePlanByIdAPI = async (id: string | undefined) => {
    if (!id) return { code: 400, msg: 'Missing ID' };
    try {
        await repo.deletePlanById(id);
        return { code: 200, msg: 'Success' };
    } catch (e: any) {
        return { code: 500, msg: e.message };
    }
};



