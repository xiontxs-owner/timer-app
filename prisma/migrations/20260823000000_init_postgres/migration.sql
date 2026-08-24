-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortBeepSound" TEXT NOT NULL DEFAULT 'classic',
    "longBeepSound" TEXT NOT NULL DEFAULT 'classic',
    "uiTheme" TEXT NOT NULL DEFAULT 'servicio',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Timer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "repetitions" INTEGER NOT NULL DEFAULT 1,
    "theme" TEXT NOT NULL DEFAULT 'default',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Timer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimerStep" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "order" INTEGER NOT NULL,
    "startBeep" TEXT NOT NULL DEFAULT 'ascending',
    "timerId" TEXT NOT NULL,

    CONSTRAINT "TimerStep_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Timer_userId_idx" ON "Timer"("userId");

-- CreateIndex
CREATE INDEX "Timer_userId_sortOrder_idx" ON "Timer"("userId", "sortOrder");

-- CreateIndex
CREATE INDEX "TimerStep_timerId_idx" ON "TimerStep"("timerId");

-- AddForeignKey
ALTER TABLE "Timer" ADD CONSTRAINT "Timer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimerStep" ADD CONSTRAINT "TimerStep_timerId_fkey" FOREIGN KEY ("timerId") REFERENCES "Timer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
