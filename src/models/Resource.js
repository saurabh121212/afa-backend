// A CMS resource: a PDF document with a title and description (Admin CMS -> Resources, website /resources).
// Soft delete (deleted_at).
module.exports = (sequelize, DataTypes) => {
  const Resource = sequelize.define(
    'Resource',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.STRING(1000), allowNull: false },
      filePath: { type: DataTypes.STRING(500), allowNull: true },
      fileName: { type: DataTypes.STRING(255), allowNull: true },
      fileSize: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      createdBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      updatedBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    },
    { tableName: 'resources', paranoid: true }
  );
  return Resource;
};
