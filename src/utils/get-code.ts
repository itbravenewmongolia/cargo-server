import { LastCode } from "../model/LastCode";

/**
 * Дараалсан, хүн уншихад ойлгомжтой код үүсгэнэ. Формат: YYMMDD + өдөр тутам
 * шинэчлэгддэг дараалал (100-аас эхэлнэ). Ж: "250713100".
 */
export const getCode = async (type: string) => {
  const currentDate = new Date();

  const todayStart = new Date(currentDate);
  todayStart.setHours(0, 0, 0, 0);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;
  const day = currentDate.getDate();

  const prefix = `${getLastDigits(year, 2)}${checkNumber(month)}${checkNumber(day)}`;

  let sequence = 100;

  const lastCode = await LastCode.findOne({ type });

  if (!lastCode) {
    const code = `${prefix}${sequence}`;
    await new LastCode({
      lastCode: code,
      changedAt: new Date(),
      type,
      sequence,
    }).save();
    return code;
  }

  if (lastCode.changedAt.getTime() >= todayStart.getTime()) {
    sequence = lastCode.sequence ? lastCode.sequence + 1 : 100;
  }

  const code = `${prefix}${sequence}`;

  await lastCode
    .set({ lastCode: code, changedAt: new Date(), sequence })
    .save();

  return code;
};

const checkNumber = (number: number) => {
  if (number > 9) return `${number}`;
  return `0${number}`;
};

function getLastDigits(number: number, count: number): number {
  const numberStr = number.toString();
  if (count <= 0 || count > numberStr.length) {
    throw new Error("Invalid count value");
  }
  return parseInt(numberStr.slice(-count), 10);
}
