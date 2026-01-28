import React, { useState, useEffect } from 'react';
import { getTeamMembers, inviteTeamMember, updateTeamRole, removeTeamMember } from '../services/teamService';
import LoadingSpinner from './LoadingSpinner';

const TeamManagement = ({ accessToken, advertiserId, onError }) => {
  const [teamMembers, setTeamMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [inviteData, setInviteData] = useState({
    email: '',
    role: 'VIEWER',
    permissions: {
      canCreateAds: false,
      canEditAds: false,
      canDeleteAds: false,
      canViewAnalytics: true,
      canManageTeam: false,
      canManageBilling: false
    }
  });

  const roles = [
    { value: 'OWNER', label: 'Owner', description: 'Full access to all features and settings' },
    { value: 'ADMIN', label: 'Admin', description: 'Can manage ads, team members, and view analytics' },
    { value: 'EDITOR', label: 'Editor', description: 'Can create and edit ads, view analytics' },
    { value: 'VIEWER', label: 'Viewer', description: 'Can view ads and analytics only' },
    { value: 'ANALYST', label: 'Analyst', description: 'Can view and export analytics only' }
  ];

  useEffect(() => {
    fetchTeamMembers();
  }, [advertiserId]);

  const fetchTeamMembers = async () => {
    setIsLoading(true);
    try {
      const members = await getTeamMembers(accessToken, advertiserId);
      setTeamMembers(members);
    } catch (error) {
      console.error('Fetch team members error:', error);
      onError({
        title: 'Team Management Error',
        message: 'Failed to load team members. Please try again.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    
    if (!inviteData.email || !inviteData.email.includes('@')) {
      onError({
        title: 'Invalid Email',
        message: 'Please enter a valid email address.',
        type: 'error'
      });
      return;
    }

    try {
      await inviteTeamMember(accessToken, advertiserId, inviteData);
      
      onError({
        title: 'Invitation Sent',
        message: `Invitation sent to ${inviteData.email}`,
        type: 'success'
      });
      
      setShowInviteModal(false);
      setInviteData({
        email: '',
        role: 'VIEWER',
        permissions: {
          canCreateAds: false,
          canEditAds: false,
          canDeleteAds: false,
          canViewAnalytics: true,
          canManageTeam: false,
          canManageBilling: false
        }
      });
      
      // Refresh team members
      fetchTeamMembers();
    } catch (error) {
      console.error('Invite team member error:', error);
      onError({
        title: 'Invitation Failed',
        message: 'Failed to send invitation. Please try again.',
        type: 'error'
      });
    }
  };

  const handleRoleUpdate = async (memberId, newRole) => {
    try {
      await updateTeamRole(accessToken, advertiserId, memberId, newRole);
      
      setTeamMembers(prev => prev.map(member =>
        member.id === memberId ? { ...member, role: newRole } : member
      ));
      
      onError({
        title: 'Role Updated',
        message: 'Team member role has been updated successfully.',
        type: 'success'
      });
      
      setShowRoleModal(false);
      setSelectedMember(null);
    } catch (error) {
      console.error('Update role error:', error);
      onError({
        title: 'Update Failed',
        message: 'Failed to update team member role. Please try again.',
        type: 'error'
      });
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Are you sure you want to remove this team member?')) {
      return;
    }

    try {
      await removeTeamMember(accessToken, advertiserId, memberId);
      
      setTeamMembers(prev => prev.filter(member => member.id !== memberId));
      
      onError({
        title: 'Member Removed',
        message: 'Team member has been removed successfully.',
        type: 'success'
      });
    } catch (error) {
      console.error('Remove member error:', error);
      onError({
        title: 'Removal Failed',
        message: 'Failed to remove team member. Please try again.',
        type: 'error'
      });
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'OWNER': return '#dc3545';
      case 'ADMIN': return '#007bff';
      case 'EDITOR': return '#28a745';
      case 'VIEWER': return '#6c757d';
      case 'ANALYST': return '#17a2b8';
      default: return '#6c757d';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <div className="team-management loading">
        <LoadingSpinner size="large" />
        <p>Loading team members...</p>
      </div>
    );
  }

  return (
    <div className="team-management">
      <div className="team-header">
        <h2>Team Management</h2>
        <button
          className="invite-btn"
          onClick={() => setShowInviteModal(true)}
        >
          + Invite Team Member
        </button>
      </div>

      {/* Team Members Table */}
      <div className="team-table-container">
        <table className="team-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last Active</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {teamMembers.map((member) => (
              <tr key={member.id}>
                <td>
                  <div className="member-info">
                    <div className="member-avatar">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="member-details">
                      <div className="member-name">{member.name}</div>
                      <div className="member-email">{member.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span
                    className="role-badge"
                    style={{ backgroundColor: getRoleColor(member.role) }}
                  >
                    {member.role}
                  </span>
                </td>
                <td>
                  <span className={`status-badge ${member.status.toLowerCase()}`}>
                    {member.status}
                  </span>
                </td>
                <td>
                  {member.lastActive ? formatDate(member.lastActive) : 'Never'}
                </td>
                <td>
                  <div className="member-actions">
                    <button
                      className="action-btn edit"
                      onClick={() => {
                        setSelectedMember(member);
                        setShowRoleModal(true);
                      }}
                      disabled={member.role === 'OWNER'}
                    >
                      Edit Role
                    </button>
                    <button
                      className="action-btn remove"
                      onClick={() => handleRemoveMember(member.id)}
                      disabled={member.role === 'OWNER'}
                    >
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Team Statistics */}
      <div className="team-stats">
        <div className="stat-card">
          <div className="stat-value">{teamMembers.length}</div>
          <div className="stat-label">Total Members</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {teamMembers.filter(m => m.status === 'ACTIVE').length}
          </div>
          <div className="stat-label">Active</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {teamMembers.filter(m => m.status === 'PENDING').length}
          </div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {teamMembers.filter(m => m.role === 'ADMIN' || m.role === 'OWNER').length}
          </div>
          <div className="stat-label">Admins</div>
        </div>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Invite Team Member</h3>
              <button
                className="modal-close"
                onClick={() => setShowInviteModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleInviteSubmit}>
              <div className="form-group">
                <label htmlFor="email">Email Address *</label>
                <input
                  type="email"
                  id="email"
                  value={inviteData.email}
                  onChange={(e) => setInviteData({ ...inviteData, email: e.target.value })}
                  placeholder="team.member@example.com"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="role">Role *</label>
                <select
                  id="role"
                  value={inviteData.role}
                  onChange={(e) => setInviteData({ ...inviteData, role: e.target.value })}
                >
                  {roles.map(role => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
                <div className="role-description">
                  {roles.find(r => r.value === inviteData.role)?.description}
                </div>
              </div>

              <div className="form-group">
                <label>Permissions</label>
                <div className="permissions-grid">
                  <label className="permission-item">
                    <input
                      type="checkbox"
                      checked={inviteData.permissions.canCreateAds}
                      onChange={(e) => setInviteData({
                        ...inviteData,
                        permissions: {
                          ...inviteData.permissions,
                          canCreateAds: e.target.checked
                        }
                      })}
                    />
                    <span>Create Ads</span>
                  </label>
                  <label className="permission-item">
                    <input
                      type="checkbox"
                      checked={inviteData.permissions.canEditAds}
                      onChange={(e) => setInviteData({
                        ...inviteData,
                        permissions: {
                          ...inviteData.permissions,
                          canEditAds: e.target.checked
                        }
                      })}
                    />
                    <span>Edit Ads</span>
                  </label>
                  <label className="permission-item">
                    <input
                      type="checkbox"
                      checked={inviteData.permissions.canDeleteAds}
                      onChange={(e) => setInviteData({
                        ...inviteData,
                        permissions: {
                          ...inviteData.permissions,
                          canDeleteAds: e.target.checked
                        }
                      })}
                    />
                    <span>Delete Ads</span>
                  </label>
                  <label className="permission-item">
                    <input
                      type="checkbox"
                      checked={inviteData.permissions.canViewAnalytics}
                      onChange={(e) => setInviteData({
                        ...inviteData,
                        permissions: {
                          ...inviteData.permissions,
                          canViewAnalytics: e.target.checked
                        }
                      })}
                    />
                    <span>View Analytics</span>
                  </label>
                  <label className="permission-item">
                    <input
                      type="checkbox"
                      checked={inviteData.permissions.canManageTeam}
                      onChange={(e) => setInviteData({
                        ...inviteData,
                        permissions: {
                          ...inviteData.permissions,
                          canManageTeam: e.target.checked
                        }
                      })}
                    />
                    <span>Manage Team</span>
                  </label>
                  <label className="permission-item">
                    <input
                      type="checkbox"
                      checked={inviteData.permissions.canManageBilling}
                      onChange={(e) => setInviteData({
                        ...inviteData,
                        permissions: {
                          ...inviteData.permissions,
                          canManageBilling: e.target.checked
                        }
                      })}
                    />
                    <span>Manage Billing</span>
                  </label>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowInviteModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit-btn"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Role Update Modal */}
      {showRoleModal && selectedMember && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Update Role for {selectedMember.name}</h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowRoleModal(false);
                  setSelectedMember(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="role-selection">
              {roles.map(role => (
                <div
                  key={role.value}
                  className={`role-option ${selectedMember.role === role.value ? 'selected' : ''}`}
                  onClick={() => handleRoleUpdate(selectedMember.id, role.value)}
                >
                  <div className="role-header">
                    <h4>{role.label}</h4>
                    {selectedMember.role === role.value && (
                      <span className="current-badge">Current</span>
                    )}
                  </div>
                  <p className="role-description">{role.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamManagement;