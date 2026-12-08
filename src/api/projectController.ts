// @ts-ignore
/* eslint-disable */
import request from '@/request'

/** 创建项目并设为经理 POST /project/add */
export async function createProject(
  body: API.ProjectCreateRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseLong>('/project/add', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 归档项目 POST /project/archive */
export async function archiveProject(body: API.DeleteRequest, options?: { [key: string]: any }) {
  return request<API.BaseResponseBoolean>('/project/archive', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 查询项目详情 GET /project/get */
export async function getProject(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getProjectParams,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseProjectVO>('/project/get', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  })
}

/** 查询我参与的项目 GET /project/list/my */
export async function listMyProjects(options?: { [key: string]: any }) {
  return request<API.BaseResponseListProjectVO>('/project/list/my', {
    method: 'GET',
    ...(options || {}),
  })
}

/** 修改项目资料 POST /project/update */
export async function updateProject(
  body: API.ProjectUpdateRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseBoolean>('/project/update', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}
