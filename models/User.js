import { Model, DataTypes } from 'sequelize';
import md5 from 'md5';
import sequelize from '../clients/db.sequelize.mysql.js';

const { USER_SECRET: SECRET_KEY } = process.env;

class Account extends Model {
  async verifyPassword(rawPassword) {
    return this.password === md5(md5(rawPassword) + SECRET_KEY);
  }
}

Account.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },

    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        len: [3, 100]
      }
    },

    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },

    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        len: [6, 255]
      }
    },

    profilePicture: {
      type: DataTypes.STRING(500),
      allowNull: true,
      defaultValue: null
    }
  },
  {
    sequelize,
    modelName: 'Account',
    tableName: 'users',
    timestamps: true,
    underscored: true,

    hooks: {
      async beforeCreate(record) {
        record.password = md5(md5(record.password) + SECRET_KEY);
      }
    }
  }
);

export default Account;