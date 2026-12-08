// @ts-ignore
/* eslint-disable */
import request from '@/request'

/** 添加已有账号为成员 POST /project/member/add */
export async function addProjectMember(
  body: API.ProjectMemberAddRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseBoolean>('/project/member/add', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 查询项目成员 GET /project/member/list */
export async function listProjectMembers(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.listProjectMembersParams,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseListProjectMemberVO>('/project/member/list', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  })
}

/** 移除项目成员 POST /project/member/remove */
export async function removeProjectMember(
  body: API.ProjectMemberRemoveRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseBoolean>('/project/member/remove', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 调整成员角色 POST /project/member/role */
export async function updateProjectMemberRole(
  body: API.ProjectMemberRoleRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseBoolean>('/project/member/role', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}
