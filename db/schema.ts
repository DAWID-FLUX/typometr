import {sqliteTable,text} from "drizzle-orm/sqlite-core";
export const draws=sqliteTable("draws",{id:text("id").primaryKey(),game:text("game").notNull(),day:text("day").notNull(),numbers:text("numbers").notNull(),source:text("source").notNull()});
export const forecasts=sqliteTable("forecasts",{id:text("id").primaryKey(),game:text("game").notNull(),day:text("day").notNull(),result:text("result").notNull(),created:text("created").notNull(),comment:text("comment")});
