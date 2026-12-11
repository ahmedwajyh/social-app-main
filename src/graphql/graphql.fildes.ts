import {
    GraphQLObjectType,
    GraphQLSchema
} from "graphql";
import { authfilds } from "../modules/auth/graphql/auth.filds";
import { authvildes } from "../modules/auth/graphql/auth.args";
import { authtyps } from "../modules/auth/graphql/auth.type";
import authService from "../modules/auth/auth.service";


export const users = [
    { id: 1, age: 20, name: "ahmed", gender: "male" },
    { id: 2, age: 22, name: "ali", gender: "male" }
];


const query = new GraphQLObjectType({

    name: "Query",

    fields: {

        getUser: {

            type: authtyps,

            args: authvildes,

            resolve: (parent: any, args: any, context: any) => {

                return authService.getuser(args);

            }

        }

    }

});

export const schema = new GraphQLSchema({
    query
});