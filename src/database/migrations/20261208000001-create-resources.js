'use strict';

// CMS: Resources (Admin "Content Management" -> Resources, website /resources).
//   resources -> a title, a description and one PDF that visitors can open / download.
//                The admin saves the details first, then uploads the PDF (like banner images).
//                file_path is relative to uploads/ (e.g. public/resources/resource-1-....pdf).
// Only active resources that have a PDF are on the website. Soft delete (deleted_at), like videos.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const adminFk = {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      references: { model: 'admins', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    };

    await queryInterface.createTable('resources', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true, allowNull: false },
      title: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.STRING(1000), allowNull: false },
      file_path: { type: Sequelize.STRING(500), allowNull: true }, // null until the PDF is uploaded
      file_name: { type: Sequelize.STRING(255), allowNull: true }, // the uploaded file's original name
      file_size: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true }, // bytes
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 }, // lower first
      created_by: adminFk,
      updated_by: adminFk,
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });
    await queryInterface.addIndex('resources', ['is_active', 'sort_order'], { name: 'resources_public_idx' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('resources');
  },
};
