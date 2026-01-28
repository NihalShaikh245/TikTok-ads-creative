import apiClient, { handleApiError } from './apiInterceptor';

export const getTeamMembers = async (accessToken, advertiserId) => {
  try {
    const response = await apiClient.get('/team/members', {
      headers: {
        'Access-Token': accessToken
      },
      params: { advertiser_id: advertiserId }
    });
    
    return response.data.data?.members || [];
  } catch (error) {
    console.error('Get team members error:', error);
    
    // Mock data for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      return [
        {
          id: 'user_1',
          name: 'John Doe',
          email: 'john@example.com',
          role: 'OWNER',
          status: 'ACTIVE',
          lastActive: new Date().toISOString(),
          permissions: {
            canCreateAds: true,
            canEditAds: true,
            canDeleteAds: true,
            canViewAnalytics: true,
            canManageTeam: true,
            canManageBilling: true
          }
        },
        {
          id: 'user_2',
          name: 'Jane Smith',
          email: 'jane@example.com',
          role: 'EDITOR',
          status: 'ACTIVE',
          lastActive: new Date(Date.now() - 86400000).toISOString(),
          permissions: {
            canCreateAds: true,
            canEditAds: true,
            canDeleteAds: false,
            canViewAnalytics: true,
            canManageTeam: false,
            canManageBilling: false
          }
        },
        {
          id: 'user_3',
          name: 'Bob Johnson',
          email: 'bob@example.com',
          role: 'VIEWER',
          status: 'PENDING',
          lastActive: null,
          permissions: {
            canCreateAds: false,
            canEditAds: false,
            canDeleteAds: false,
            canViewAnalytics: true,
            canManageTeam: false,
            canManageBilling: false
          }
        }
      ];
    }
    
    throw handleApiError(error);
  }
};

export const inviteTeamMember = async (accessToken, advertiserId, inviteData) => {
  try {
    const response = await apiClient.post('/team/invite', {
      advertiser_id: advertiserId,
      email: inviteData.email,
      role: inviteData.role,
      permissions: inviteData.permissions
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Invite team member error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      return {
        success: true,
        invitationId: 'inv_' + Date.now(),
        message: 'Invitation sent successfully'
      };
    }
    
    throw handleApiError(error);
  }
};

export const updateTeamRole = async (accessToken, advertiserId, memberId, newRole) => {
  try {
    const response = await apiClient.put(`/team/members/${memberId}/role`, {
      advertiser_id: advertiserId,
      role: newRole
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Update team role error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      return {
        success: true,
        message: 'Role updated successfully'
      };
    }
    
    throw handleApiError(error);
  }
};

export const removeTeamMember = async (accessToken, advertiserId, memberId) => {
  try {
    const response = await apiClient.delete(`/team/members/${memberId}`, {
      headers: {
        'Access-Token': accessToken
      },
      data: { advertiser_id: advertiserId }
    });
    
    return response.data;
  } catch (error) {
    console.error('Remove team member error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      return {
        success: true,
        message: 'Member removed successfully'
      };
    }
    
    throw handleApiError(error);
  }
};