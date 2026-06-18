function buildAuthUserDto(user, profile) {
  const dto = {
    id: user.id,
    email: user.email,
    role: user.role,
    displayName: profile?.display_name || user.email,
  };

  if (user.phone_number) {
    dto.phoneNumber = user.phone_number;
  }

  dto.emailVerifiedAt = user.email_verified_at ? new Date(user.email_verified_at).toISOString() : null;

  return dto;
}

module.exports = {
  buildAuthUserDto,
};
