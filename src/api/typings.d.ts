declare namespace API {
  type BaseResponseBoolean = {
    code?: number
    data?: boolean
    message?: string
  }

  type BaseResponseListProjectMemberVO = {
    code?: number
    data?: ProjectMemberVO[]
    message?: string
  }

  type BaseResponseListProjectVO = {
    code?: number
    data?: ProjectVO[]
    message?: string
  }

  type BaseResponseLoginUserVO = {
    code?: number
    data?: LoginUserVO
    message?: string
  }

  type BaseResponseLong = {
    code?: number
    data?: number
    message?: string
  }

  type BaseResponsePageUserVO = {
    code?: number
    data?: PageUserVO
    message?: string
  }

  type BaseResponseProjectVO = {
    code?: number
    data?: ProjectVO
    message?: string
  }

  type BaseResponseString = {
    code?: number
    data?: string
    message?: string
  }

  type BaseResponseUserVO = {
    code?: number
    data?: UserVO
    message?: string
  }

  type DeleteRequest = {
    id?: number
  }

  type getProjectParams = {
    id: number
  }

  type getUserByIdParams = {
    id: number
  }

  type getUserVOByIdParams = {
    id: number
  }

  type listProjectMembersParams = {
    projectId: number
  }

  type LoginUserVO = {
    id?: number
    userAccount?: string
    userName?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
    createTime?: string
    updateTime?: string
  }

  type PageUserVO = {
    pageNumber?: number
    pageSize?: number
    totalRow?: number
    totalPage?: number
    records?: UserVO[]
  }

  type ProjectCreateRequest = {
    projectName?: string
    description?: string
  }

  type ProjectMemberAddRequest = {
    projectId?: number
    userAccount?: string
  }

  type ProjectMemberRemoveRequest = {
    projectId?: number
    userId?: number
  }

  type ProjectMemberRoleRequest = {
    projectId?: number
    userId?: number
    projectRole?: string
  }

  type ProjectMemberVO = {
    id?: number
    projectId?: number
    userId?: number
    projectRole?: string
    userAccount?: string
    userName?: string
    userAvatar?: string
    createTime?: string
  }

  type ProjectUpdateRequest = {
    id?: number
    projectName?: string
    description?: string
  }

  type ProjectVO = {
    id?: number
    projectName?: string
    description?: string
    creatorId?: number
    status?: string
    projectRole?: string
    createTime?: string
    updateTime?: string
  }

  type UserAddRequest = {
    userName?: string
    userAccount?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
  }

  type UserEditMyRequest = {
    userName?: string
    userAvatar?: string
    userProfile?: string
  }

  type UserLoginRequest = {
    userAccount?: string
    userPassword?: string
  }

  type UserQueryRequest = {
    pageNum?: number
    pageSize?: number
    sortField?: string
    sortOrder?: string
    id?: number
    userName?: string
    userAccount?: string
    userProfile?: string
    userRole?: string
  }

  type UserRegisterRequest = {
    userAccount?: string
    userPassword?: string
    checkPassword?: string
  }

  type UserUpdateRequest = {
    id?: number
    userName?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
  }

  type UserVO = {
    id?: number
    userAccount?: string
    userName?: string
    userAvatar?: string
    userProfile?: string
    userRole?: string
    createTime?: string
  }
}
