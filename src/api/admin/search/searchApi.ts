import request from "@/core/utils/request.ts";
import { DocumentSearchParam } from "@/api/admin/search/searchData.ts";
import { DocumentListData } from "@/api/trajectory/book/bookData.ts";

enum API {

    GET_DOCUMENT_LIST = '/admin/search/getDocumentList',



}
export const getDocumentListAPI = (data: DocumentSearchParam) => request.post<any, DocumentListData>(API.GET_DOCUMENT_LIST, data);
