const { User } = require('../../src/models');
const userService = require('../../src/services/userService');
const ApiError = require('../../src/utils/ApiError');

// Mock Sequelize Model
jest.mock('../../src/models', () => ({
    User: {
        create: jest.fn(),
        findOne: jest.fn(),
    },
}));

describe('User Service', () => {
    let newUser;

    beforeEach(() => {
        jest.clearAllMocks();
        newUser = {
            username: 'testuser',
            email: 'test@example.com',
            password: 'password123',
        };
    });

    describe('createUser', () => {
        it('should create a user when data is valid', async () => {
            User.findOne.mockResolvedValue(null);
            User.create.mockResolvedValue(newUser);

            const result = await userService.createUser(newUser);
            expect(result).toEqual(newUser);
            expect(User.create).toHaveBeenCalledWith(expect.objectContaining(newUser));
        });

        it('should ignore privileged fields supplied by the caller', async () => {
            User.findOne.mockResolvedValue(null);
            User.create.mockResolvedValue(newUser);

            await userService.createUser({ ...newUser, role: 'admin', companyId: 7, isActive: false });

            expect(User.create).toHaveBeenCalledWith(
                expect.not.objectContaining({ role: 'admin', companyId: 7, isActive: false })
            );
        });

        it('should assign the role provided by trusted callers', async () => {
            User.findOne.mockResolvedValue(null);
            User.create.mockResolvedValue(newUser);

            await userService.createUser(newUser, { role: 'admin' });

            expect(User.create).toHaveBeenCalledWith(expect.objectContaining({ role: 'admin' }));
        });

        it('should throw an error if email is already taken', async () => {
            User.findOne.mockResolvedValue({ email: newUser.email });

            await expect(userService.createUser(newUser)).rejects.toThrow(ApiError);
            await expect(userService.createUser(newUser)).rejects.toThrow('Email already taken');
        });
    });
});
