"use client";

import { useState, useEffect } from "react";
import { X, UserPlus, Shield, Eye, User, ChevronDown, Trash2 } from "lucide-react";
import { Routes } from "@/data/routes";

interface Member {
  id: string;
  role: string;
  joinedAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  };
}

interface TeamPanelProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
  currentUserId?: string;
}

const roleLabels: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  admin: { label: "Admin", icon: <Shield className="h-3 w-3" />, color: "text-purple-600 bg-purple-100" },
  member: { label: "Member", icon: <User className="h-3 w-3" />, color: "text-blue-600 bg-blue-100" },
  viewer: { label: "Viewer", icon: <Eye className="h-3 w-3" />, color: "text-gray-600 bg-gray-100" },
};

export function TeamPanel({ projectId, isOpen, onClose, currentUserId }: TeamPanelProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState("");
  const [openRoleMenu, setOpenRoleMenu] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchMembers();
    }
  }, [isOpen, projectId]);

  const fetchMembers = async () => {
    try {
      const res = await fetch(Routes.api.projectMembers(projectId));
      const data = await res.json();
      if (data.success) {
        setMembers(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch members:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;

    setIsInviting(true);
    setError("");

    try {
      const res = await fetch(Routes.api.projectMembers(projectId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = await res.json();

      if (data.success) {
        setMembers(prev => [...prev, data.data]);
        setInviteEmail("");
        setShowInviteForm(false);
      } else {
        setError(data.message);
      }
    } catch (error) {
      setError("Failed to add member");
    } finally {
      setIsInviting(false);
    }
  };

  const handleChangeRole = async (memberId: string, newRole: string) => {
    try {
      const res = await fetch(`${Routes.api.projectMembers(projectId)}/${memberId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();

      if (data.success) {
        setMembers(prev => prev.map(m => (m.id === memberId ? { ...m, role: newRole } : m)));
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Failed to change role:", error);
    }
    setOpenRoleMenu(null);
  };

  const handleRemove = async (memberId: string, memberName: string) => {
    if (!confirm(`Remove ${memberName} from this project?`)) return;

    try {
      const res = await fetch(`${Routes.api.projectMembers(projectId)}/${memberId}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (data.success) {
        setMembers(prev => prev.filter(m => m.id !== memberId));
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Failed to remove member:", error);
    }
  };

  const currentUserMember = members.find(m => m.user.id === currentUserId);
  const isAdmin = currentUserMember?.role === "admin";

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-black/50">
      <div className="flex h-full w-full max-w-md flex-col overflow-hidden bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-4">
          <h2 className="text-lg font-semibold text-gray-900">Team Members</h2>
          <button onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              {/* Add Member */}
              {isAdmin && (
                <div className="mb-6">
                  {showInviteForm ? (
                    <div className="space-y-3">
                      <input
                        type="email"
                        value={inviteEmail}
                        onChange={e => setInviteEmail(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handleInvite()}
                        placeholder="Email address"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <select
                          value={inviteRole}
                          onChange={e => setInviteRole(e.target.value)}
                          className="flex-1 rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                          <option value="viewer">Viewer</option>
                        </select>
                        <button
                          onClick={handleInvite}
                          disabled={isInviting || !inviteEmail.trim()}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          {isInviting ? "Adding..." : "Add"}
                        </button>
                        <button
                          onClick={() => {
                            setShowInviteForm(false);
                            setInviteEmail("");
                            setError("");
                          }}
                          className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100"
                        >
                          Cancel
                        </button>
                      </div>
                      {error && <p className="text-sm text-red-600">{error}</p>}
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowInviteForm(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-200 px-4 py-2 text-gray-500 hover:border-gray-300 hover:text-gray-700"
                    >
                      <UserPlus className="h-4 w-4" />
                      Add member
                    </button>
                  )}
                </div>
              )}

              {/* Members List */}
              <div className="space-y-2">
                {members.map(member => {
                  const defaultRole = {
                    label: "Member",
                    icon: <User className="h-3 w-3" />,
                    color: "text-blue-600 bg-blue-100",
                  };
                  const roleInfo = roleLabels[member.role] ?? roleLabels.member ?? defaultRole;
                  const isCurrentUser = member.user.id === currentUserId;

                  return (
                    <div key={member.id} className="group flex items-center gap-3 rounded-lg p-3 hover:bg-gray-50">
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-sm font-medium text-white">
                        {(member.user.name || member.user.email).charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-gray-900">
                            {member.user.name || member.user.email}
                          </span>
                          {isCurrentUser && <span className="text-xs text-gray-400">(you)</span>}
                        </div>
                        <span className="block truncate text-xs text-gray-500">{member.user.email}</span>
                      </div>

                      {/* Role Badge / Selector */}
                      {isAdmin && !isCurrentUser ? (
                        <div className="relative">
                          <button
                            onClick={() => setOpenRoleMenu(openRoleMenu === member.id ? null : member.id)}
                            className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${roleInfo.color}`}
                          >
                            {roleInfo.icon}
                            {roleInfo.label}
                            <ChevronDown className="h-3 w-3" />
                          </button>

                          {openRoleMenu === member.id && (
                            <div className="absolute right-0 top-full z-10 mt-1 min-w-[120px] rounded-lg border border-gray-200 bg-white shadow-lg">
                              {Object.entries(roleLabels).map(([role, info]) => (
                                <button
                                  key={role}
                                  onClick={() => handleChangeRole(member.id, role)}
                                  className={`flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 ${
                                    member.role === role ? "text-blue-600" : "text-gray-700"
                                  }`}
                                >
                                  {info.icon}
                                  {info.label}
                                </button>
                              ))}
                              <hr className="my-1 border-gray-100" />
                              <button
                                onClick={() => {
                                  handleRemove(member.id, member.user.name || member.user.email);
                                  setOpenRoleMenu(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3 w-3" />
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${roleInfo.color}`}>
                          {roleInfo.icon}
                          {roleInfo.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Member count */}
              <p className="mt-6 text-center text-xs text-gray-400">
                {members.length} member{members.length !== 1 ? "s" : ""}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
