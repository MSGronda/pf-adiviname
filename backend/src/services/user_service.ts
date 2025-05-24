import {userPersistence} from "../persistance/user_persistence";
import {User} from "../models/users";


export class UserService {


    public async getOrCreateUser(googleId: string, displayName: string, email: string, photoUrl: string): Promise<User> {
        return userPersistence.getOrCreateUser(googleId, displayName, email, photoUrl)
    }

}

export const userService = new UserService();