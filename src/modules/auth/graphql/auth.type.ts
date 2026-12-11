import { GraphQLObjectType } from "graphql";
import { authfilds } from "./auth.filds.js";

export const authtyps = new GraphQLObjectType({
    name: "UserType",
    fields: authfilds
});